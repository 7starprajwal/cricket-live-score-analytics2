const { verifyAccessToken } = require("../utils/jwt");
const User = require("../models/User");

async function authMiddleware(req, res, next) {
  const header = req.headers.authorization || "";
  const reject = () => res.status(401).json({success:false, message:"Please sign in again."});
  if (!header.startsWith("Bearer ")) return reject();
  let claims;
  try {
    claims = verifyAccessToken(header.slice(7));
  } catch {
    return reject();
  }
  if (typeof claims?.userId !== "string" || !/^[a-f0-9]{24}$/i.test(claims.userId)) return reject();
  let account;
  try {
    account = await User.findById(claims.userId).select("role isActive accessVersion").lean();
  } catch {
    return res.status(503).json({success:false, message:"Account verification unavailable."});
  }
  if (!account?.isActive || (claims.accessVersion ?? 0) !== (account.accessVersion ?? 0)) return reject();
  req.user = {userId:claims.userId, role:account.role === "admin" && claims.role === "admin" ? "admin" : "user"};
  return next();
}

function adminMiddleware(req, res, next) {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }

  if (req.user.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Admin access required",
    });
  }

  next();
}

module.exports = {
  authMiddleware,
  adminMiddleware,
};
