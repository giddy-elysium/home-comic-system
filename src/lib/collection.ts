export type IssueStatus = "owned" | "wanted";

export type SeriesState = Record<number, IssueStatus>;

export type CollectionState = Record<string, SeriesState>;

export type IssueStatusEntry = {
  seriesId: string;
  issueNumber: number;
  status: IssueStatus;
};

export function countStatus(seriesState: SeriesState, status: IssueStatus) {
  return Object.values(seriesState).filter((value) => value === status).length;
}

export function countCollectionStatus(collection: CollectionState, status: IssueStatus) {
  return Object.values(collection).reduce((sum, seriesState) => sum + countStatus(seriesState, status), 0);
}
