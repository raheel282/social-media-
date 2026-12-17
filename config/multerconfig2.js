const multer = require("multer");

const storage = multer.memoryStorage();
const Memoryupload = multer({ storage: storage });
module.exports = Memoryupload;