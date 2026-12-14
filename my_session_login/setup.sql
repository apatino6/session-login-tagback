-- make the database
create database if not exists tagback;
use tagback;

-- table for user accounts
-- password holds the hashed password and salt is used to hash it
create table if not exists users (
  id int auto_increment primary key,
  username varchar(50) not null unique,
  email varchar(100) not null,
  password varchar(128) not null,
  salt varchar(32) not null
);
