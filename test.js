import mongoose from "mongoose";
let x = async function connect() {
  try {
    if (mongoose.connection.readyState === 1) {
      return;
    }

    await mongoose.connect(`mongodb://nrgchandra:Chandra1608@ac-xnkqqgo-shard-00-00.joj6e1j.mongodb.net:27017,ac-xnkqqgo-shard-00-01.joj6e1j.mongodb.net:27017,ac-xnkqqgo-shard-00-02.joj6e1j.mongodb.net:27017/?ssl=true&replicaSet=atlas-zrz97g-shard-0&authSource=admin&appName=Cluster0`);

    console.log("MongoDB connected successfully");
  } catch (error) {
    console.error("MongoDB connection failed:");
    console.error(error);
    throw error;
  }
}
x();