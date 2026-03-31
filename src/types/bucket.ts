export interface BucketStats {
  size: string;
  objectCount: number;
  versioning: string;
}

export interface Bucket {
  name: string;
  region: string;
  publicAccess: string;
  creationDate: string;
  stats: BucketStats;
}
