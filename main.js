const express = require('express');
const app = express();
const userModel = require("./models/user");
const postModel = require("./models/post");
const commentModel = require("./models/comment");
const jwt = require('jsonwebtoken');
const fs = require('fs');
const imageToBase64 = require('image-to-base64');
const bcrypt = require('bcrypt');
const path = require("path");
const url = require("url");
const nodemailer = require('nodemailer');
const mongoose = require('mongoose');
const cookieParser = require('cookie-parser');
const multerconfig = require('./config/multerconfig');
const upload = require('./config/multerconfig');
const Memoryupload = require('./config/multerconfig2');
const user = require('./models/user');

app.set("view engine" , "ejs");
app.use(express.json());
app.use(express.urlencoded({extended : true}));
app.use(express.static(path.join(__dirname , 'public')));
app.use(cookieParser());
app.use ((req, res, next) => {
    res.locals.url = req.originalUrl;
    res.locals.host = req.get('host');
    res.locals.protocol = req.protocol;
    next();
});

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.MAIL_USER,
        pass: process.env.MAIL_PASSWORD
    }
  });

app.get('/' , function(req,res) {
    res.render("index");
})

app.post('/create' , function(req,res) {
    const {username , name , age , email , password} = req.body;
    bcrypt.genSalt(10, function(err, salt) {
        bcrypt.hash(password, salt,  async function(err, hash) {
            let user = await userModel.create({
                username,
                name,
                email,
                age,
                password: hash
            })
            let token = jwt.sign({email : email , userid : user._id , username : username} , process.env.JWT_SECRET);
            res.cookie('token' , token);
            res.send("registered");
        });
    });
})

app.get('/login' , function(req,res) {
    res.render("login");
})

app.post('/login' , async function(req,res) {
    const {email , password} = req.body;
    let user = await userModel.findOne({email});
    if (!user) {
        res.send("something went wrong");
    }
    bcrypt.compare(password, user.password, function(err, result) {
        if (result) {
            let token = jwt.sign({email : email , userid : user._id} , process.env.JWT_SECRET);
            res.cookie('token' , token);
            res.redirect('/profile');
        }
        else {
            res.send("something went wrong");
        }
    });
})

app.post('/post' , isloggedin , async function(req,res) {
    let user = await userModel.findOne({email : req.user.email});
    const content = req.body.content;
    let post = await postModel.create({
        user : user._id,
        content
    })
    user.posts.push(post._id);
    await user.save();
    res.redirect('/profile');
})

app.get('/logout' , function(req,res) {
    res.cookie('token' , "");
    res.redirect('/login');
})

app.get('/profile' , isloggedin ,async function(req,res) {
    let user = await userModel.findOne({email : req.user.email}).populate("posts");
    let comment = await commentModel.find().populate("userID");
    res.render("profile" , {user, comment});
})

app.get('/like/:id' ,isloggedin, async function(req,res) {
    let post = await postModel.findOne({_id : req.params.id}).populate("user");
    post.likes.push(req.user.userid);
    await post.save();
    res.redirect('/profile');
})

app.get('/unlike/:id' ,isloggedin, async function(req,res) {
    let post = await postModel.findOne({_id : req.params.id}).populate("user");
    post.likes.pop(req.user.userid);
    await post.save();
    res.redirect('/feed?option=liked');
})

app.get('/likee/:id/:option' ,isloggedin, async function(req,res) {
    let post = await postModel.findOne({_id : req.params.id}).populate("user");
    post.likes.push(req.user.userid);
    await post.save();
    res.redirect(`/feed?option=${req.params.option}`);
})

app.get('/unlikee/:id/:option' ,isloggedin, async function(req,res) {
    let post = await postModel.findOne({_id : req.params.id}).populate("user");
    post.likes.pop(req.user.userid);
    await post.save();
    res.redirect(`/feed?option=${req.params.option}`);
})

app.get('/add' , isloggedin , function(req,res) {
    res.render("add" , {user2 : null});
})

app.post('/search' , isloggedin , async function(req,res) {
    let username = req.body.username;
    let user1 = await userModel.findOne({_id : req.user.userid});
    let user2 = await userModel.findOne({username});
    res.render('add' , {user1 , user2});
})

app.get('/edit/:id' , isloggedin ,async function(req,res) {
    let post = await postModel.findOne({_id : req.params.id})
    res.render('edit' , {post});
})

app.post('/update/:id' , isloggedin , async function(req,res) {
    let content = req.body.content;
    let updatedPost = await postModel.findOneAndUpdate({_id : req.params.id} , {content} , {new : true});
    res.redirect('/profile');
})

app.get('/feed' , isloggedin , async function(req,res) {
    res.render("feed" , {option : null});
})

app.post('/feed' , isloggedin ,async function(req,res) {
    let option = req.body.option || req.query.option;
    let users = await userModel.find().populate("posts");
    let user1 = await userModel.findOne({_id : req.user.userid});
    let comment = await commentModel.find().populate("userID");
    let data = req.user.userid;
    res.render("feed" , {users , user1 , option , data , comment});
})

function isloggedin(req, res, next) {
    if (req.cookies.token === "") {
        res.send("you must be loggin in");
    }
    else {
        let data = jwt.verify(req.cookies.token , process.env.JWT_SECRET);
        req.user = data;
        next();
    }
  
}

app.get('/set' , isloggedin , function(req,res) {
    res.render("set");
})

app.post('/setPic' , upload.single("file") ,  isloggedin , async function (req,res) {
    const profilepic = req.file.filename;
    let updatedUser = await userModel.findOneAndUpdate({email : req.user.email} , {profilepic} , {new : true});
    res.redirect('/profile');
})

app.get('/delete/:id' , isloggedin , async function(req,res) {
    let post = await postModel.findOneAndDelete({_id : req.params.id});
    res.redirect('/profile');
})

app.get('/addFriend/:id' , isloggedin , async function(req,res) {
    let user1 = await userModel.findOne({email : req.user.email});
    let user2 = await userModel.findOne({_id : req.params.id});
    if (user1.requestSent.includes(req.params.id)) {
        user1.requestSent.pop(req.params.id);
        user2.requestReceived.pop(req.user.userid);
    }
    else {
        user1.requestSent.push(req.params.id);
        user2.requestReceived.push(req.user.userid);
    }
    await user1.save();
    await user2.save();
    res.render('add' , {user1,user2});
})

app.get('/request' , isloggedin , async function(req,res) {
    let users = await userModel.find();
    let user = await userModel.findOne({email : req.user.email});
    res.render("requestPage" , {users , user});
})

app.get('/accept/:id' , isloggedin , async function(req,res) {
    let user1 = await userModel.findOne({email : req.user.email});
    let user2 = await userModel.findOne({_id : req.params.id});
    user1.friends.push(req.params.id);
    user2.friends.push(req.user.userid);
    await user1.save();
    await user2.save();
    res.redirect('/request');
})

app.get('/remove/:id' , isloggedin , async function(req,res) {
    let user1 = await userModel.findOne({email : req.user.email});
    let user2 = await userModel.findOne({_id : req.params.id});
    user1.requestReceived.pop(req.params.id);
    user2.requestSent.pop(req.user.userid);
    await user1.save();
    await user2.save();
    res.redirect('/request');
})

app.get('/myfriends' , isloggedin , async function(req,res) {
    let user1 = await userModel.findOne({_id : req.user.userid});
    let user2 = await userModel.find();
    res.render('myfriends' , {user1 , user2});
})

app.get('/removeFriend/:id' , isloggedin , async function(req,res) {
    let user1 = await userModel.findOne({_id : req.user.userid});
    let user2 = await userModel.findOne({_id : req.params.id});
    user1.friends.pop(req.params.id);
    user2.friends.pop(req.user.userid);
    await user1.save();
    await user2.save();
    res.redirect('/myfriends')
})

app.get('/viewProfile/:id' , isloggedin , async function(req,res){
    let user = await userModel.findOne({_id : req.params.id}).populate("posts");
    res.render('viewProfile' , {user});
})

app.listen(3000 , function() {
    console.log("server is listening on port 3000");
})

app.post('/postFile' ,Memoryupload.single('file'), isloggedin , async function (req,res) {
    const content = req.file.buffer.toString('base64');
    let user = await userModel.findOne({_id : req.user.userid});
    let post = await postModel.create({
        user : user._id,
        base64 : true,
        content
    })
    user.posts.push(post._id);
    await user.save(); 
    res.redirect('/profile');
})

app.get('/comment/:id/:url' , isloggedin , async function(req,res) {
    let post = await postModel.findOne({_id : req.params.id});
    res.render("comment" , {post});
})

app.post('/comment/:id/comment/:id/:url' , isloggedin , async function(req,res) {
    let content= req.body.comment;
    let comment = await commentModel.create({
        content,
        postID : req.params.id,
        userID : req.user.userid
    })
    
    if (req.params.url == "profile") {
        res.redirect('/profile');
    }
    else if (req.params.url == "feed") {
        res.redirect('/feed');
    }
})

app.get('/settings' , isloggedin , function(req,res) {
    res.render("settings");
})

app.get('/deleteAccount' , isloggedin , async function(req,res) {
    let user = await userModel.findOneAndDelete({_id : req.user.userid});
    res.redirect('/logout');
})

app.get('/resetPassword' , isloggedin , async function(req,res) {
    let user = await userModel.findOne({_id : req.user.userid});
    res.render("reset" , {user});
})

app.post('/resetEmail' , isloggedin ,async function(req,res) {
    const resetUrl = `http://localhost:3000/reset`;
    const email = req.user.email;
    const mailOptions = {
        from: process.env.MAIL_USER,
        to: email,
        subject: 'Password Reset Request',
        html: `
          <h2>Password Reset</h2>
          <p>You requested a password reset. Click the link below:</p>
          <a href="${resetUrl}">Reset Password</a>
          <p>This link expires in 1 hour.</p>
        `
      };

      await transporter.sendMail(mailOptions);
      res.send("email sent in your inbox");
})


