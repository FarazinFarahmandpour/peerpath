// Creates an error that the error handler in app.js turns into a JSON response
module.exports = function httpError(status, message) {
    const error = new Error(message);
    error.status = status;
    return error;
};
