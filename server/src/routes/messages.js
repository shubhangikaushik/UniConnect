import {Router} from "express";
import Message from "../models/Message.js";
import User from "../models/User.js";
import {auth} from "../middleware/auth.js";
const router=Router();router.use(auth);
router.get("/:userId",async(req,res)=>{
 const other=await User.findById(req.params.userId);if(!other||other.status!=="approved")return res.status(404).json({message:"Student not found"});
 const msgs=await Message.find({$or:[{sender:req.user._id,recipient:other._id},{sender:other._id,recipient:req.user._id}]}).populate("sender","name").populate("recipient","name").sort({createdAt:1}).limit(300);res.json(msgs);
});
router.post("/:userId",async(req,res)=>{
 const text=(req.body.text||"").trim();if(!text)return res.status(400).json({message:"Message cannot be empty"});
 const recipient=await User.findById(req.params.userId);if(!recipient||recipient.status!=="approved")return res.status(404).json({message:"Student not found"});
 const msg=await Message.create({sender:req.user._id,recipient:recipient._id,text});await msg.populate("sender recipient","name");res.status(201).json(msg);
});
export default router;
