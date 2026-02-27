const express = require("express");
const fs = require("fs");
const { v4: uuidv4 } = require("uuid");
const cors = require("cors");

const app = express();
const PORT = 3000;
const DB_FILE = "database.json";

/* ---------- MIDDLEWARE ---------- */

app.use(express.json());
app.use(cors());
app.use(express.static("public"));

/* ---------- BASE DE DONNÉES ---------- */

function loadDB(){
    if(!fs.existsSync(DB_FILE)){
        fs.writeFileSync(DB_FILE, JSON.stringify({users:[]}, null, 2));
    }
    return JSON.parse(fs.readFileSync(DB_FILE));
}

function saveDB(db){
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

function generateAccountNumber(){
    return "CM" + Math.floor(Math.random()*1000000000);
}

/* ---------- PAGE ACCUEIL ---------- */

app.get("/", (req,res)=>{
    res.sendFile(__dirname + "/public/index.html");
});

/* ---------- INSCRIPTION ---------- */

app.post("/register",(req,res)=>{
    const {username,password} = req.body;

    if(!username || !password){
        return res.status(400).json({message:"Champs manquants"});
    }

    const db = loadDB();

    if(db.users.find(u=>u.username === username)){
        return res.status(400).json({message:"Utilisateur existe déjà"});
    }

    const newUser = {
        id: uuidv4(),
        username,
        password,
        accountNumber: generateAccountNumber(),
        balance: 10000,
        history:[]
    };

    db.users.push(newUser);
    saveDB(db);

    res.json({
        message:"Compte créé avec succès",
        accountNumber:newUser.accountNumber
    });
});

/* ---------- LOGIN ---------- */

app.post("/login",(req,res)=>{
    const {username,password} = req.body;
    const db = loadDB();

    const user = db.users.find(
        u=>u.username===username && u.password===password
    );

    if(!user){
        return res.status(401).json({message:"Identifiants incorrects"});
    }

    res.json(user);
});

/* ---------- TRANSFERT ---------- */

app.post("/transfer",(req,res)=>{
    const {senderAccount, recipientAccount, amount} = req.body;

    const db = loadDB();

    const sender = db.users.find(u=>u.accountNumber===senderAccount);
    const recipient = db.users.find(u=>u.accountNumber===recipientAccount);

    if(!sender || !recipient){
        return res.status(404).json({message:"Compte introuvable"});
    }

    if(amount<=0){
        return res.status(400).json({message:"Montant invalide"});
    }

    if(sender.balance < amount){
        return res.status(400).json({message:"Solde insuffisant"});
    }

    sender.balance -= amount;
    recipient.balance += amount;

    sender.history.push(`Envoyé ${amount}€ à ${recipient.username}`);
    recipient.history.push(`Reçu ${amount}€ de ${sender.username}`);

    saveDB(db);

    res.json({
        message:"Transfert réussi",
        newBalance: sender.balance
    });
});

/* ---------- ANNUAIRE ---------- */

app.get("/directory",(req,res)=>{
    const db = loadDB();

    res.json(
        db.users.map(u=>({
            username:u.username,
            accountNumber:u.accountNumber
        }))
    );
});

/* ---------- SERVEUR ---------- */

app.listen(PORT,()=>{
    console.log("🚀 Banque serveur lancé sur http://localhost:"+PORT);
});