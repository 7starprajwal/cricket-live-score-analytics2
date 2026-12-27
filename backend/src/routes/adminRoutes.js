"use strict";
const router = require("express").Router();
const User = require("../models/User");
const Match = require("../models/Match");
const { authMiddleware, adminMiddleware } = require("../middleware/authMiddleware");

router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
}, authMiddleware, adminMiddleware, (req, res, next) => {
  const { JWT_ACCESS_SECRET: access, JWT_REFRESH_SECRET: refresh } = process.env;
  if (!access?.trim() || !refresh?.trim() || access === refresh ||
      access === "dev_access_secret" || refresh === "dev_refresh_secret") {
    return res.status(503).json({success:false, message:"Configure distinct private JWT secrets before enabling administration."});
  }
  next();
});

router.get("/overview", async (req, res) => {
  const [accounts, formats, latest, recent] = await Promise.all([
    User.aggregate([{ $group: { _id:null, total:{$sum:1},
      active:{$sum:{$cond:["$isActive",1,0]}},
      admins:{$sum:{$cond:[{$eq:["$role","admin"]},1,0]}}
    }}]),
    Match.aggregate([{ $group:{_id:"$matchType", total:{$sum:1},
      completed:{$sum:{$cond:["$matchEnded",1,0]}}
    }}, {$sort:{total:-1,_id:1}}]),
    Match.findOne().sort({lastSyncedAt:-1}).select("lastSyncedAt").lean(),
    Match.find().sort({lastSyncedAt:-1,_id:-1}).limit(5).select("name matchId status lastSyncedAt").lean()
  ]);
  res.json({success:true,data:{accounts:accounts[0] || {total:0,active:0,admins:0},
    formats, latest:latest?.lastSyncedAt || null, recent}});
});

const publicFields = "name email role isActive createdAt lastLogin";
function listing(model, fields, searchFields, sort, filters) {
  return async (req,res) => {
    const { q="", page="1", filter="all" } = req.query;
    if (typeof q !== "string" || q.length > 80 || typeof page !== "string" ||
        !/^[1-9][0-9]{0,5}$/.test(page) || typeof filter !== "string" ||
        !Object.hasOwn(filters, filter)) {
      return res.status(400).json({success:false, message:"Invalid filter or page."});
    }
    const query = {...filters[filter]};
    if (q.trim()) {
      const pattern = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      query.$or = searchFields.map(field => ({[field]:pattern}));
    }
    const total = await model.countDocuments(query);
    const pages = Math.max(1, Math.ceil(total / 15));
    const current = Math.min(Number(page), pages);
    const rows = await model.find(query).select(fields).sort(sort).skip((current-1)*15).limit(15).lean();
    res.json({success:true, data:{total, pages, page:current, rows}});
  };
}
router.get("/users", listing(User, publicFields, ["name","email"], {createdAt:-1,_id:-1},
  {all:{}, active:{isActive:true}, disabled:{isActive:false}, admins:{role:"admin"}}));
router.get("/matches", listing(Match, "name matchId matchType seriesName status lastSyncedAt venue",
  ["name","teams","seriesName","venue"], {lastSyncedAt:-1,_id:-1},
  {all:{}, test:{matchType:"test"}, odi:{matchType:"odi"}, t20:{matchType:"t20"}}));

router.patch("/users/:id/status", async (req,res) => {
  const id = req.params.id;
  const active = req.body?.isActive;
  if (!/^[a-f0-9]{24}$/i.test(id) || typeof active !== "boolean" || Object.keys(req.body).length !== 1)
    return res.status(400).json({success:false,message:"Invalid account update."});
  if (id.toLowerCase() === req.user.userId.toLowerCase())
    return res.status(403).json({success:false,message:"You cannot change your own access."});
  const updated = await User.findOneAndUpdate(
    {_id:id,role:"user",isActive:!active},
    {$set:{isActive:active,refreshToken:null},$inc:{accessVersion:1}},
    {new:true,runValidators:true}
  ).select(publicFields).lean();
  if (!updated) return res.status(409).json({success:false,message:"Account unavailable or changed. Refresh and try again."});
  res.json({success:true,data:updated});
});
router.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  res.status(503).json({success:false,message:"Could not access admin records. Refresh and try again."});
});
module.exports = router;
