import "dotenv/config";
import mongoose from "mongoose";import bcrypt from "bcryptjs";import User from "./models/User.js";
await mongoose.connect(process.env.MONGO_URI);
const email=(process.env.ADMIN_EMAIL||"admin@uniconnect.local").toLowerCase();
const existing=await User.findOne({email});
if(existing){console.log("Admin already exists:",email);}
else{await User.create({name:process.env.ADMIN_NAME||"UniConnect Admin",email,password:await bcrypt.hash(process.env.ADMIN_PASSWORD||"ChangeMe123!",12),role:"admin",status:"approved"});console.log("Admin created:",email);}
await mongoose.disconnect();
