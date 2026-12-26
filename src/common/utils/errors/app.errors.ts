class HttpError extends Error {
  override message;
  statusCode;
  errorCode;
  data;

  constructor(
    message: string = "Http request Error",
    statusCode: number = 400,
    errorCode: string = "Http_ERROR",
    data: object|null  = {}
  ) {
    super(message);
    this.message = message;
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.data = data;
  }
}

export default HttpError;