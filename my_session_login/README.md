# tagback session login

login that saves the user in a session

- /signup makes an account and saves a hashed password in mysql
- /login checks the password and saves the user in req.session.user
- /profile shows the username from the session
- /logout destroys the session

## how to run

1. run setup.sql in mysql to make the tagback database and users table
2. set your mysql password as an environment variable called ROOTPASS
3. run these commands

```
npm install
npm start
```

4. go to http://localhost:3000 and sign up then log in
