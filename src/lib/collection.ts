export type IssueStatus = "owned" | "wanted";

export type CollectionState = Record<number, IssueStatus>;

export function countStatus(issues: { id: number }[], collection: CollectionState, status: IssueStatus) {
  return issues.filter((issue) => collection[issue.id] === status).length;
}

export function countCollectionStatus(collection: CollectionState, status: IssueStatus) {
  return Object.values(collection).filter((value) => value === status).length;
}
