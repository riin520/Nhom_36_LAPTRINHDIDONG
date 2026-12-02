/**
 * Express 4 khong tu bat promise bi reject, nen moi handler async phai boc qua day.
 */
function asyncHandler(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;
