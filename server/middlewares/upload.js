const crypto = require("crypto");
const fs = require("fs/promises");
const path = require("path");
const multer = require("multer");
const httpError = require("../utils/httpError");

const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, "..", "uploads");
const MAX_SIZE_MB = 5;

const parseFile = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_SIZE_MB * 1024 * 1024, files: 1 },
}).single("file");

// Look at the first bytes of the file, because its name and type can be faked
const getExtension = (buffer) => {
    const start = buffer.subarray(0, 12).toString("latin1");
    if (start.startsWith("%PDF-")) return "pdf";
    if (start.startsWith("\x89PNG\r\n\x1a\n")) return "png";
    if (start.startsWith("\xff\xd8\xff")) return "jpg";
    if (start.startsWith("RIFF") && start.slice(8) === "WEBP") return "webp";
    return null;
};

// "image", "pdf", or "" when the url is not one of our own uploads
const getAttachmentType = (url) => {
    const match = typeof url === "string" && url.match(/^\/uploads\/[0-9a-f-]{36}\.(pdf|png|jpg|webp)$/);
    if (!match) return "";
    return match[1] === "pdf" ? "pdf" : "image";
};

// Reads one file from the "file" field, saves it and puts its url in req.fileUrl
const upload = (req, res, next) => {
    parseFile(req, res, async (error) => {
        try {
            if (error?.code === "LIMIT_FILE_SIZE") {
                throw httpError(400, `The file can be up to ${MAX_SIZE_MB} MB.`);
            }
            if (error) throw httpError(400, "The file could not be uploaded.");

            const extension = req.file && getExtension(req.file.buffer);
            if (!extension) throw httpError(400, "Please choose an image (PNG, JPG, WEBP) or a PDF.");

            const name = `${crypto.randomUUID()}.${extension}`;
            await fs.mkdir(UPLOAD_DIR, { recursive: true });
            await fs.writeFile(path.join(UPLOAD_DIR, name), req.file.buffer);
            req.fileUrl = `/uploads/${name}`;
            next();
        } catch (err) {
            next(err);
        }
    });
};

module.exports = { UPLOAD_DIR, upload, getAttachmentType };
