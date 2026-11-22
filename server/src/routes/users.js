import {Router} from "express";
import User from "../models/User.js";
import {auth,adminOnly} from "../middleware/auth.js";
const router=Router();
const safe=u=>({id:u._id,name:u.name,email:u.email,department:u.department,year:u.year,bio:u.bio,role:u.role,status:u.status,connections:u.connections});
router.use(auth);
router.get("/",async(req,res)=>{const users=await User.find({status:"approved",_id:{$ne:req.user._id}}).select("-password").sort({name:1});res.json(users.map(safe));});
router.put("/",async(req,res)=>{const {name,department,year,bio}=req.body;const u=await User.findByIdAndUpdate(req.user._id,{name,department,year,bio},{new:true});res.json({user:safe(u)});});
router.get("/pending",adminOnly,async(req,res)=>{const users=await User.find({status:"pending"}).select("-password");res.json(users.map(safe));});
router.patch("/:id/approve",adminOnly,async(req,res)=>{const status=req.body.status==="rejected"?"rejected":"approved";const u=await User.findByIdAndUpdate(req.params.id,{status},{new:true}).select("-password");if(!u)return res.status(404).json({message:"User not found"});res.json({user:safe(u)});});
router.post("/:id/connect",async(req,res)=>{
 if(req.params.id===String(req.user._id))return res.status(400).json({message:"Cannot connect to yourself"});
 const other=await User.findById(req.params.id);if(!other||other.status!=="approved")return res.status(404).json({message:"Student not found"});
 const exists=req.user.connections.some(x=>String(x)===String(other._id));
 if(exists){req.user.connections.pull(other._id);other.connections.pull(req.user._id);}else{req.user.connections.addToSet(other._id);other.connections.addToSet(req.user._id);}
 await req.user.save();await other.save();res.json({connected:!exists});
});
export default router;
