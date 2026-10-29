const dotenv = require("dotenv");

dotenv.config();

const app = require("./app");
const connectDB = require("./config/db");

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    /*
     * Connect to MongoDB first.
     */
    await connectDB();

    /*
     * Start Express server.
     */
    app.listen(PORT, () => {
      console.log("");
      console.log("======================================");
      console.log("🏏 Cricket Analytics Backend");
      console.log("======================================");
      console.log(
        `🚀 Server: http://localhost:${PORT}`
      );
      console.log(
        `🏏 Cricket API: http://localhost:${PORT}/api/cricket`
      );
      console.log(
        `🤖 ML API: http://localhost:${PORT}/api/ml`
      );
      console.log(
        `❤️ Health: http://localhost:${PORT}/api/health`
      );
      console.log("======================================");
      console.log("");
    });
  } catch (error) {
    console.error(
      "Failed to start backend:",
      error.message
    );

    process.exit(1);
  }
}

startServer();