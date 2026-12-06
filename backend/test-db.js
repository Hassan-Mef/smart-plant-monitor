const db = require("./db");

async function testConnection() {
    try {
        const result = await db.query("SELECT NOW()");
        console.log("Database test successful!");
        console.log("PostgreSQL time:", result.rows[0].now);
    } catch (error) {
        console.error("Database connection failed:", error.message);
    } finally {
        await db.end();
    }
}

testConnection();