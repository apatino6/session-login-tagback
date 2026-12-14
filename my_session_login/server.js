// load the packages
const express = require("express");
const crypt = require("crypto");
const session = require("express-session");
const cookieParser = require("cookie-parser");
const mysql = require("mysql2");

const app = express();
const port = 3000;

// my db password is stored in an environment variable called rootpass
const pass = process.env.ROOTPASS;

// connect to the tagback database
const conn = mysql.createConnection({ host: "localhost", user: "root", password: pass, database: "tagback", port: 3306 });

// read form data and serve the html files in the public folder
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));
app.use(cookieParser());

// set up the session
// there is no maxAge so the cookie ends when the browser closes
app.use(session({
  secret: process.env.SESSION_SECRET || "tagback_secret", // signs the session cookie
  resave: false,                                          // do not save the session if nothing changed
  saveUninitialized: false,                               // do not save empty sessions
  cookie: {
    httpOnly: true,                                       // js in the browser cannot read the cookie
    secure: false                                         // set to true if using https
  }
}));

// settings for hashing passwords
const hash_rounds = 100;
const hash_length = 64;

// check the database connection
conn.connect(function (err) {
  if (err)
    console.log("could not connect to mysql", err);
  else
    console.log("database connected");
});

// make a new account
app.post("/signup", function (req, res) {
  let username = req.body.username;
  let email = req.body.email;
  let plain_pass = req.body.password;

  // make a random salt and hash the password with it
  let salt = crypt.randomBytes(16).toString("hex");
  let hashed_pass = crypt.pbkdf2Sync(plain_pass, salt, hash_rounds, hash_length, "sha512").toString("hex");

  let sql = "insert into users (username, email, password, salt) values (?, ?, ?, ?)";
  conn.query(sql, [username, email, hashed_pass, salt], function (err, result) {
    if (err) {
      console.log("error adding user", err);
      res.send('<p>could not make the account. that username may be taken. <a href="signup.html">try again</a></p>');
    } else {
      res.send('<p>account made for ' + username + '. <a href="login.html">login here</a></p>');
    }
  });
});

// log in
app.post("/login", function (req, res) {
  let username = req.body.username;
  let plain_pass = req.body.password;

  // find the user by username
  let sql = "select * from users where username = ?";
  conn.query(sql, [username], function (err, result) {
    if (err) {
      console.log("error finding user", err);
      return res.send("<p>something went wrong</p>");
    }

    // no user with that username
    if (result.length === 0) {
      return res.send('<p>your username or password is wrong. <a href="login.html">login here</a></p>');
    }

    // hash the typed password with the saved salt and compare
    let found_user = result[0];
    let hashed_pass = crypt.pbkdf2Sync(plain_pass, found_user.salt, hash_rounds, hash_length, "sha512").toString("hex");

    if (hashed_pass !== found_user.password) {
      return res.send('<p>your username or password is wrong. <a href="login.html">login here</a></p>');
    }

    // save the user info in the session
    req.session.user = { username: found_user.username, email: found_user.email };
    res.send('<p>you are logged in ' + found_user.username + '. visit your <a href="/profile">profile</a></p>');
  });
});

// profile page shows the username from the session
app.get("/profile", function (req, res) {
  if (!req.session.user) {
    res.send('<p>you are not logged in. <a href="login.html">login here</a></p>');
  } else {
    res.send(
      "<h1>profile</h1>" +
      "<p>hi " + req.session.user.username + "</p>" +
      "<p>email: " + req.session.user.email + "</p>" +
      '<p><a href="/">home</a> | <a href="/logout">logout</a></p>'
    );
  }
});

// logout destroys the session
app.get("/logout", function (req, res) {
  req.session.destroy(function (err) {
    if (err) {
      res.send("<p>error logging out</p>");
    } else {
      // remove the session cookie from the browser
      res.clearCookie("connect.sid");
      res.send('<p>you are logged out. <a href="login.html">login here</a></p>');
    }
  });
});

// start the server
app.listen(port, function () {
  console.log("server running at http://localhost:" + port);
});
