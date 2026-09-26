
import mongoose  from "mongoose";
// --- Avatar Sub-Schema ---
  const avatarSchema = new mongoose.Schema(
    {
      public_id: {
        type: String,
        required: false,
        trim: true
      },
      url: {
        type: String,
        required: false,
        trim: true
      },
      size: {
        type: Number,
        required: false,
        min: 0
      }
    },
    { _id: false } // Prevent separate _id for subdocument
  );

const userSchema = new mongoose.Schema({
    avatar:avatarSchema,

    fullName:{
        type:String,
        required:[true,"full name is required"],
    },
    email:{
        type:String,
        required:[true,"email is required"],
        unique:true
    },
    password:{
        type:String,
        required:[true,"password is required"],
    },
    isVerified:{
        type:Boolean,
        default:false
    },
    isPro:{
        type:Boolean,
        default:false
    },
    forgotPasswordToken:String,
    forgotPasswordTokenExpiry:Date,
    verifyToken:String,
    verifyTokenExpiry:Date,
    accessToken:String,
    accessTokenExpiry:Date,
    refreshToken:String,
    refreshTokenExpiry:Date


},{
    timestamps: true,
}
)


const User = mongoose.models.User || mongoose.model("User", userSchema);

export default User;