import os
import json
import time
from typing import Optional, Any
import redis
from dotenv import load_dotenv

load_dotenv()

REDIS_HOST = os.getenv("REDIS_HOST", "")
REDIS_PORT = int(os.getenv("REDIS_PORT", "6379"))

class RedisCache:
    def __init__(self):
        self.client = None
        self._memory_cache = {} # fallback cache: {key: (value, expire_at)}

        if REDIS_HOST:
            try:
                self.client = redis.Redis(
                    host=REDIS_HOST,
                    port=REDIS_PORT,
                    decode_responses=True,
                    socket_connect_timeout=2
                )
                # Test connection
                self.client.ping()
                print(f"INFO: Connected to Redis at {REDIS_HOST}:{REDIS_PORT}")
            except Exception as e:
                print(f"WARNING: Redis connection failed ({e}). Falling back to in-memory cache.")
                self.client = None
        else:
            print("INFO: Redis host not configured. Using in-memory cache fallback.")

    def get(self, key: str) -> Optional[str]:
        if self.client:
            try:
                return self.client.get(key)
            except Exception as e:
                print(f"WARNING: Redis error in get ({e}). Falling back to in-memory.")
        
        # Memory fallback
        if key in self._memory_cache:
            val, expire_at = self._memory_cache[key]
            if expire_at is None or expire_at > time.time():
                return val
            else:
                # Expired
                del self._memory_cache[key]
        return None

    def set(self, key: str, value: str, expire: int = 300) -> bool:
        if self.client:
            try:
                self.client.set(key, value, ex=expire)
                return True
            except Exception as e:
                print(f"WARNING: Redis error in set ({e}). Falling back to in-memory.")
        
        # Memory fallback
        expire_at = time.time() + expire if expire else None
        self._memory_cache[key] = (value, expire_at)
        return True

    def delete(self, key: str) -> bool:
        if self.client:
            try:
                self.client.delete(key)
                return True
            except Exception as e:
                print(f"WARNING: Redis error in delete ({e}). Falling back to in-memory.")
        
        # Memory fallback
        if key in self._memory_cache:
            del self._memory_cache[key]
            return True
        return False

# Global single instance of the cache
cache_service = RedisCache()
