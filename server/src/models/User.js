import mongoose from "mongoose";
const userSchema = new mongoose.Schema({
  name:{type:String,required:true,trim:true},
  email:{type:String,required:true,unique:true,lowercase:true,trim:true},
  password:{type:String,required:true},
  department:{type:String,default:"CSE"},
  year:{type:String,default:"3rd Year"},
  bio:{type:String,default:""},
  role:{type:String,enum:["student","admin"],default:"student"},
  status:{type:String,enum:["pending","approved","rejected"],default:"pending"},
  connections:[{type:mongoose.Schema.Types.ObjectId,ref:"User"}]
},{timestamps:true});
export default mongoose.model("User",userSchema);
