import { Router } from "express";
import Notice from "../models/Notice.js";
import { auth, adminOnly } from "../middleware/auth.js";

const router = Router();

router.use(auth);

router.get("/", async (req, res) => {
  try {
    const notices = await Notice.find()
      .populate("author", "name")
      .sort({ createdAt: -1 })
      .limit(100);

    res.json(notices);
  } catch (error) {
    res.status(500).json({ message: "Could not fetch notices" });
  }
});

router.post("/", adminOnly, async (req, res) => {
  try {
    const title = (req.body.title || "").trim();
    const description = (req.body.description || "").trim();

    if (!title || !description) {
      return res.status(400).json({
        message: "Title and description are required"
      });
    }

    const notice = await Notice.create({
      title,
      description,
      author: req.user._id
    });

    await notice.populate("author", "name");
    res.status(201).json(notice);
  } catch (error) {
    res.status(500).json({ message: "Could not publish notice" });
  }
});

router.delete("/:id", adminOnly, async (req, res) => {
  try {
    const notice = await Notice.findByIdAndDelete(req.params.id);

    if (!notice) {
      return res.status(404).json({ message: "Notice not found" });
    }

    res.json({ message: "Notice deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Could not delete notice" });
  }
});

export default router;
