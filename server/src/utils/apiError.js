class ApiError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    this.status = status;
    this.code = code;
    if (fields) {
      this.fields = fields;
    }
  }
}

module.exports = ApiError;
