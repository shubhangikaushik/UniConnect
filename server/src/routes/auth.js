import {Router} from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import {auth} from "../middleware/auth.js";
const router=Router();
const safe=u=>({id:u._id,name:u.name,email:u.email,department:u.department,year:u.year,bio:u.bio,role:u.role,status:u.status,connections:u.connections});
router.post("/register",async(req,res)=>{
 try{
  const {name,email,password,department,year}=req.body;
  if(!name||!email||!password||password.length<8) return res.status(400).json({message:"Name, email and password (8+ characters) are required"});
  if(await User.findOne({email})) return res.status(409).json({message:"Email already registered"});
  const user=await User.create({name,email,password:await bcrypt.hash(password,12),department,year,status:"pending"});
  res.status(201).json({message:"Registration submitted. Wait for admin approval.",user:safe(user)});
 }catch(e){res.status(500).json({message:"Registration failed"});}
});
router.post("/login",async(req,res)=>{
 const user=await User.findOne({email:req.body.email?.toLowerCase()});
 if(!user||!(await bcrypt.compare(req.body.password||"",user.password))) return res.status(401).json({message:"Invalid email or password"});
 if(user.status!=="approved"&&user.role!=="admin") return res.status(403).json({message:`Account ${user.status}. Please wait for administrator approval.`});
 const token=jwt.sign({id:user._id},process.env.JWT_SECRET,{expiresIn:"7d"});
 res.json({token,user:safe(user)});
});
router.get("/me",auth,(req,res)=>res.json({user:safe(req.user)}));
export default router;
