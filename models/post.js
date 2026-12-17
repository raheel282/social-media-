const mongoose = require('mongoose');
const { type } = require('os');

mongoose.connect("mongodb://127.0.0.1:27017/miniproject");

const postSchema = mongoose.Schema({
    
    user : 
        {
         type:mongoose.Schema.Types.ObjectId , ref : "user"
        }
    ,

    date : {
        type : Date,
        default : Date.now
    },

    content : String,
    likes : [
        {
            type:mongoose.Schema.Types.ObjectId , ref : "user"
        }
    ] , 

    base64:
        {
            type: Boolean,
            default : false
        },

})

module.exports = mongoose.model('post' , postSchema);