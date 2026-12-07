const jwt = require("jsonwebtoken");

const protect = (req, res, next) => {
    const authHeader = req.headers.authorization || "";
    const [scheme, token] = authHeader.split(" ");

    if (scheme !== "Bearer" || !token) {
        return res.status(401).json({ message: "Authentication required. Please sign in." });
    }

    if (!process.env.JWT_SECRET) {
        return res.status(500).json({ message: "Authentication configuration error." });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (!decoded.userId) {
            return res.status(401).json({ message: "Invalid authentication token." });
        }
        req.userId = decoded.userId;
        next();
    } catch (error) {
        return res.status(401).json({ message: "Your session is invalid or has expired. Please sign in again." });
    }
};

module.exports = protect;
