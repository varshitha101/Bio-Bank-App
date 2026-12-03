const http = require("http");
const fs = require("fs");
const path = require("path");
const url = require("url");
const os = require("os");

const HTTP_PORT = 8000;

// Function to get local network IP address
function getLocalNetworkIP() {
    const interfaces = os.networkInterfaces();
    for (const name of Object.keys(interfaces)) {
        for (const interface of interfaces[name]) {
            // Skip over non-IPv4 and internal (i.e. 127.0.0.1) addresses
            if (interface.family === "IPv4" && !interface.internal) {
                return interface.address;
            }
        }
    }
    return "localhost"; // fallback if no network IP is found
}

const NETWORK_IP = getLocalNetworkIP();
console.log(`Local Network IP Address from script: ${NETWORK_IP}`); // Log the local network IP address

// MIME types mapping
const mimeTypes = {
    ".html": "text/html",
    ".js": "application/javascript",
    ".css": "text/css",
    ".json": "application/json",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".svg": "image/svg+xml",
    ".ico": "image/x-icon",
    ".woff": "font/woff",
    ".woff2": "font/woff2",
    ".ttf": "font/ttf",
    ".eot": "application/vnd.ms-fontobject",
    ".otf": "font/otf",
};

// Request handler function
const requestHandler = (req, res) => {
    const parsedUrl = url.parse(req.url, true);
    let pathname;
    try {
        pathname = decodeURIComponent(parsedUrl.pathname);
    } catch (error) {
        res.writeHead(400);
        res.end("Invalid URL");
        return;
    }

    // Route root to login.html
    if (pathname === "/") {
        pathname = "/login.html";
    }

    // Handle favicon requests
    if (pathname === "/favicon.ico") {
        res.writeHead(204);
        res.end();
        return;
    }

    // Set CORS headers
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

    // Handle OPTIONS requests
    if (req.method === "OPTIONS") {
        res.writeHead(200);
        res.end();
        return;
    }

    // Remove leading slash and construct file path
    const filePath = path.join(__dirname, pathname.substring(1) || "login.html");
    const extname = path.extname(filePath).toLowerCase();
    const contentType = mimeTypes[extname] || "application/octet-stream";

    // Read and serve the file
    fs.readFile(filePath, (error, content) => {
        if (error) {
            if (error.code === "ENOENT") {
                // console.log("404 - File not found:", filePath);
                res.writeHead(404, { "Content-Type": "text/html" });
                res.end("<h1>404 Not Found</h1><p>The requested file was not found.</p>");
            } else {
                // console.log("500 - Server error:", error);
                res.writeHead(500, { "Content-Type": "text/html" });
                res.end("<h1>500 Internal Server Error</h1>");
            }
        } else {
            // console.log("200 - Serving:", pathname);
            res.writeHead(200, { "Content-Type": contentType });
            res.end(content);
        }
    });
};

// Start HTTP server
console.log("🌐 Starting HTTP Server...");
console.log("========================================");
console.log("Server will be available at:");
console.log("  Local:   http://localhost:" + HTTP_PORT);
console.log("  Network: http://" + NETWORK_IP + ":" + HTTP_PORT);
console.log("========================================");

const httpServer = http.createServer(requestHandler);

httpServer.listen(HTTP_PORT, () => {
    console.log("HTTP Server running on port " + HTTP_PORT);
    console.log("Press Ctrl+C to stop the server");
    console.log("");
});

httpServer.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
        console.error("Port " + HTTP_PORT + " is already in use. Please choose a different port.");
    } else {
        console.error("HTTP Server error:", err);
    }
    process.exit(1);
});

// Handle graceful shutdown
process.on("SIGINT", () => {
    console.log("\nServer shutting down gracefully...");
    process.exit(0);
});
