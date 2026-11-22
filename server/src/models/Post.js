import mongoose from "mongoose";

const commentSchema = new mongoose.Schema({
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },
  text: {
    type: String,
    required: true,
    trim: true
  },
  clientActionId: {
    type: String
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const postSchema = new mongoose.Schema({
  author: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  text: {
    type: String,
    required: true,
    trim: true,
    maxlength: 2000
  },
  likes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  }],
  comments: [commentSchema],
  clientActionId: {
    type: String
  }
}, { timestamps: true });

postSchema.index(
  { author: 1, clientActionId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      clientActionId: { $type: "string" }
    }
  }
);
export default mongoose.model("Post", postSchema);

