import mongoose  from "mongoose";

export async function connect(){
    try {
        mongoose.connect(process.env.MONGO_URL!);
        const connection = mongoose.connection;
        connection.on('connected', ()=>{
            console.log("mogo db connected successfully");
        })
    } catch (error) {
        console.log("something went wrong");
        console.error(error);
    }
}