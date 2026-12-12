import helmet from "helmet";

const helmetHeaders = helmet({
  contentSecurityPolicy: {
    useDefaults: false,
    directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] },
  },
 
  crossOriginResourcePolicy: { policy: "cross-origin" },
  xFrameOptions: { action: "deny" },
  referrerPolicy: { policy: "no-referrer" },

});

function noStore(_req, res, next) {
  res.setHeader("Cache-Control", "no-store");
  next();
}

export const securityHeaders = [helmetHeaders, noStore];

export function corsOptions(allowedOrigins) {
  return {
    origin(origin, callback) {
      
      callback(null, !origin || allowedOrigins.includes(origin));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    maxAge: 600,
  };
}
