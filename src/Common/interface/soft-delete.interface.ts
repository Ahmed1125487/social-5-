// every collection that supports soft delete carries this field:
// null/undefined = alive, a Date = deleted at that moment
export interface ISoftDeletable {
  deleted_at?: Date | null;
}
