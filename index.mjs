import express from 'express';
import mysql from 'mysql2/promise';

const app = express();

app.set('view engine', 'ejs');
app.use(express.static('public'));

app.use(express.urlencoded({ extended: true }));

const pool = mysql.createPool({
    host: "d6q8diwwdmy5c9k9.cbetxkdyhwsb.us-east-1.rds.amazonaws.com",
    user: "rbrflvfdduhi7w2y",
    password: "gr0z4bisy6h6b5p7",
    database: "n06xtbo36rb1bwoo",
    connectionLimit: 10,
    waitForConnections: true
});

//routes
app.get('/', async (req, res) => {
    // author dropdown
    const authorsSql = `
    SELECT authorId, firstName, lastName
    FROM authors
    ORDER BY lastName `;
    const [authorRow] = await pool.query(authorsSql);

    // category dropdown
    const categoriesSql = `
    SELECT DISTINCT category
    FROM quotes
    ORDER BY category `;
    const [categoryRow] = await pool.query(categoriesSql);

    res.render('home.ejs', { authorRow, categoryRow });
});


app.get('/searchByAuthor', async (req, res) => {
    const authorId = req.query.authorId;
    const sql = `SELECT authorId, firstName, lastName, quote
               FROM authors
               NATURAL JOIN quotes
               WHERE authorId = ?`;
    const [rows] = await pool.query(sql, [authorId]);
    res.render('results.ejs', { rows });
});

app.get('/searchByKeyword', async (req, res) => {
    const keyword = (req.query.keyword || '').trim();

    // If keyword too short check
    if (keyword.length < 3) {
        const [authorRow] = await pool.query(`
      SELECT authorId, firstName, lastName
      FROM authors
      ORDER BY lastName `);

        const [categoryRow] = await pool.query(`
      SELECT DISTINCT category
      FROM quotes
      ORDER BY category`);

        const error = "Keyword must be at least 3 characters long.";

        return res.render('home.ejs', { authorRow, categoryRow, error });
    }

    // Normal search if keyword is ok
    const sql = `
    SELECT authorId, firstName, lastName, quote, category
    FROM authors
    NATURAL JOIN quotes
    WHERE quote LIKE ?  `;
    const sqlParams = [`%${keyword}%`];
    const [rows] = await pool.query(sql, sqlParams);

    res.render('results.ejs', { rows });
});


app.get('/searchByCategory', async (req, res) => {
    const category = req.query.category;

    const sql = `
    SELECT authorId, firstName, lastName, quote, category
    FROM authors
    NATURAL JOIN quotes
    WHERE category = ?  `;
    const [rows] = await pool.query(sql, [category]);

    res.render('results.ejs', { rows });
});


//local API
app.get('/api/authors/:authorId', async (req, res) => {
    let authorID = req.params.authorId
    let sql = `SELECT *
                FROM authors
                WHERE authorId = ?`;
    const [rows] = await pool.query(sql, [authorID]);
    res.send(rows);
});

//Add Author and Quotes

app.get('/addQuote', async (req, res) => {
    // Authors dropdown
    const [authors] = await pool.query(
    `SELECT authorId, firstName, lastName
    FROM authors
    ORDER BY lastName  `);

    // Categories dropdown 
    const [categories] = await pool.query(
    `SELECT DISTINCT category
    FROM quotes
    ORDER BY category  `);

    res.render('addQuote.ejs', { authors, categories });
});




app.post('/addQuote', async (req, res) => {
    const quote = req.body.quote;
    const authorId = req.body.authorId;
    const category = req.body.category;  

    const sql = 
    `INSERT INTO quotes (quote, authorId, category)
    VALUES (?, ?, ?)  `;
    const params = [quote, authorId, category];

    await pool.query(sql, params);

    const [authors] = await pool.query(
    `SELECT authorId, firstName, lastName
    FROM authors
    ORDER BY lastName  `);

    const [categories] = await pool.query(
    `SELECT DISTINCT category
    FROM quotes
    ORDER BY category  `);

    res.render('addQuote.ejs', { authors, categories });
});


app.get('/addAuthor', (req, res) => {
    res.render('addAuthor.ejs')
});

//Stores author data into the database
app.post('/addAuthor', async (req, res) => {
    const firstName = req.body.fn;
    const lastName = req.body.ln;
    const dob = req.body.dob;
    const dod = req.body.dod;
    const sex = req.body.sex;
    const profession = req.body.profession;
    const country = req.body.country;
    const portraitURL = req.body.portraitURL;
    const biography = req.body.biography;

    const sql = 
    `INSERT INTO authors
      (firstName, lastName, dob, dod, sex, profession, country, portrait, biography)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;

    const sqlParams = [
        firstName,
        lastName,
        dob,
        dod,
        sex,
        profession,
        country,
        portraitURL,
        biography
    ];

    await pool.query(sql, sqlParams);
    res.render('addAuthor.ejs');
});

app.get('/searchByLikes', async (req, res) => {
    let minLikes = parseInt(req.query.minLikes);
    let maxLikes = parseInt(req.query.maxLikes);

    // Fallback for not a number
    if (isNaN(minLikes)) minLikes = 0;
    if (isNaN(maxLikes)) maxLikes = 999999;

    const sql = 
    `SELECT authorId, firstName, lastName, quote, category, likes
    FROM authors
    NATURAL JOIN quotes
    WHERE likes BETWEEN ? AND ?
    ORDER BY likes  `;

    const [rows] = await pool.query(sql, [minLikes, maxLikes]);

    res.render('results.ejs', { rows });
});

app.get("/dbTest", async (req, res) => {
    try {
        const [rows] = await pool.query("SELECT CURDATE()");
        res.send(rows);
    } catch (err) {
        console.error("Database error:", err);
        res.status(500).send("Database error!");
    }
});//dbTest

app.listen(3000, () => {
    console.log("Express server running")
})
