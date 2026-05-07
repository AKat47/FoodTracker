import { CategoryFilter } from "./CategoryFilter";
import { MemberFilter }   from "./MemberFilter";

export function FilterBar({ filterCat, filterMember, onCatChange, onMemberChange }) {
  return (
    <>
      <CategoryFilter value={filterCat}    onChange={onCatChange}    />
      <MemberFilter   value={filterMember} onChange={onMemberChange} />
    </>
  );
}
