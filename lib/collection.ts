export type IssueStatus = "owned" | "wanted";

export type CollectionState = Record<string, Record<number, IssueStatus>>;

export type IssueStatusEntry = {
  seriesId: string;
  issueNumber: number;
  status: IssueStatus;
};
