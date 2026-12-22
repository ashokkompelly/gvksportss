// Allow credentialed browser requests only from the configured frontend origin.
export function apiCors(origin) {
  return (req, res, next) => {
    res.vary('Origin');
    if (req.headers.origin === origin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      if (req.method === 'OPTIONS') {
        res.setHeader(
          'Access-Control-Allow-Methods',
          'GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS',
        );
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
        return res.sendStatus(204);
      }
    } else if (req.method === 'OPTIONS') {
      return res.sendStatus(403);
    }
    next();
  };
}
