import { Inbox } from "lucide-react";

import { EmptyState } from "@/components/shared/empty-state";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type EmptyTableProps = {
  title: string;
  description: string;
  columns: string[];
};

export function EmptyTable({ title, description, columns }: EmptyTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          {columns.map((column) => (
            <TableHead key={column}>{column}</TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell colSpan={columns.length} className="p-0">
            <EmptyState icon={Inbox} title={title} description={description} />
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  );
}

