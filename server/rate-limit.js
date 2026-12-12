export function createRateLimiter({limit=100,windowMs=60000,now=Date.now}={}){
const buckets=new Map();
return key=>{const time=now();let bucket=buckets.get(key);if(!bucket||time-bucket.start>=windowMs){bucket={start:time,count:0};buckets.set(key,bucket)}bucket.count++;if(buckets.size>2000)for(const[k,v]of buckets)if(time-v.start>=windowMs)buckets.delete(k);return bucket.count<=limit};
}

