export type IssueStatus = "owned" | "wanted";

export type CollectionState = Record<number, IssueStatus>;

export function countCollectionStatus(collection: CollectionState, status: IssueStatus) {
  return Object.values(collection).filter((value) => value === status).length;
}
