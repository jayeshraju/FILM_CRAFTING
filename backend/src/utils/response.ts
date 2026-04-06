export const sendSuccess = (data: any, message: string = 'Success', statusCode: number = 200) => {
  return {
    success: true,
    message,
    statusCode,
    data,
  };
};

export const sendError = (error: string, statusCode: number = 400) => {
  return {
    success: false,
    error,
    statusCode,
  };
};

export const paginate = (page: number = 1, limit: number = 10) => {
  const skip = (page - 1) * limit;
  return { skip, limit };
};
