import {Router} from "express";
import Post from "../models/Post.js";
import {auth} from "../middleware/auth.js";
const router=Router();router.use(auth);
const populate={path:"author",select:"name department year"};
router.get("/",async(req,res)=>{const posts=await Post.find().populate(populate).populate("comments.author","name").sort({createdAt:-1}).limit(100);res.json(posts);});
router.post("/",async(req,res)=>{
 const text=(req.body.text||"").trim();if(!text)return res.status(400).json({message:"Post cannot be empty"});
 if(req.body.clientActionId){const prior=await Post.findOne({clientActionId:req.body.clientActionId});if(prior)return res.status(200).json(prior);}
 const post=await Post.create({author:req.user._id,text,clientActionId:req.body.clientActionId});await post.populate(populate);res.status(201).json(post);
});
router.post("/:id/like",async(req,res)=>{
 const post=await Post.findById(req.params.id);if(!post)return res.status(404).json({message:"Post not found"});
 const liked=post.likes.some(x=>String(x)===String(req.user._id));
 if(liked)post.likes.pull(req.user._id);else post.likes.addToSet(req.user._id);
 await post.save();await post.populate(populate);res.json({liked:!liked,post});
});
router.post("/:id/comments", async (req, res) => {
  const text = (req.body.text || "").trim();
  const clientActionId = req.body.clientActionId;

  if (!text) {
    return res.status(400).json({
      message: "Comment cannot be empty"
    });
  }

  const post = await Post.findById(req.params.id);

  if (!post) {
    return res.status(404).json({
      message: "Post not found"
    });
  }

  if (clientActionId) {
    const existing = post.comments.find(
      c => c.clientActionId === clientActionId
    );

    if (existing) {
      await post.populate(populate);
      await post.populate("comments.author", "name");
      return res.status(200).json(post);
    }
  }

  post.comments.push({
    author: req.user._id,
    text,
    clientActionId
  });

  await post.save();
  await post.populate(populate);
  await post.populate("comments.author", "name");

  res.status(201).json(post);
});
export default router;
