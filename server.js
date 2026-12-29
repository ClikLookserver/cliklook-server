const express = require('express');
const app = express();
const PORT = process.env.PORT || 3000;
app.use(express.static('docs'));
app.get('/', (req,res)=> res.sendFile(__dirname + '/docs/index.html'));
app.listen(PORT, ()=> console.log('ClikLook ON '+PORT));
