const respon = (statusCode, data, message, res) => {
  res.status(statusCode).json({
    playLoad: data,
    message,
    // metadata: {
    //   prev: "",
    //   next: "",
    //   current: "",
    // },
  });
};

module.exports = respon;
