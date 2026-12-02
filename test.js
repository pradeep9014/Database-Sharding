const crypto = require('crypto');

const data = 'Hello Worslds';

const hash = crypto
    .createHash('sha256')
    .update(data,"utf-8")
    .digest();

console.log(hash);

console.log(hash.readUInt32BE(0))