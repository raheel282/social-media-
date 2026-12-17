const mongoose = require('mongoose');

mongoose.connect("mongodb://127.0.0.1:27017/miniproject");

const commentSchema = mongoose.Schema({
    content : String,
    
    postID : {
        type:mongoose.Schema.Types.ObjectId , ref : "post"
    },

    userID : {
        type:mongoose.Schema.Types.ObjectId , ref : "user"
    }
})

module.exports = mongoose.model('comment' , commentSchema);