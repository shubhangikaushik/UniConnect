import jwt from "jsonwebtoken";
import User from "../models/User.js";
export async function auth(req,res,next){
 try{
  const token=(req.headers.authorization||"").replace(/^Bearer\s+/,"");
  if(!token) return res.status(401).json({message:"Authentication required"});
  const payload=jwt.verify(token,process.env.JWT_SECRET);
  const user=await User.findById(payload.id);
  if(!user || user.status!=="approved") return res.status(401).json({message:"Account not approved"});
  req.user=user; next();
 }catch(e){return res.status(401).json({message:"Invalid or expired token"});}
}
export function adminOnly(req,res,next){if(req.user?.role!=="admin") return res.status(403).json({message:"Admin access required"});next();}
