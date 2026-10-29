const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    const mongoURI = process.env.MONGODB_URI;

    if (!mongoURI) {
      throw new Error(
        "MONGODB_URI is not defined in .env"
      );
    }

    const connection =
      await mongoose.connect(mongoURI);

    console.log("");
    console.log("======================================");
    console.log("✅ MongoDB Connected");
    console.log(
      `📦 Database: ${connection.connection.name}`
    );
    console.log("======================================");
    console.log("");

    return connection;
  } catch (error) {
    console.error("");
    console.error(
      "❌ MongoDB Connection Error:",
      error.message
    );
    console.error("");

    throw error;
  }
};

module.exports = connectDB;