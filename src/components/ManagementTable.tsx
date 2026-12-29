import {
  Table,
  TableHeader,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
} from "./ui/table";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
type Entry = {
  id: string;
  name: string;
  details: string[];
  status: string;
  disabled?: boolean;
  edit: () => void;
};
export function ManagementTable({
  headers,
  rows,
}: {
  headers: string[];
  rows: Entry[];
}) {
  if (!rows.length) return null;
  return (
    <Table className="management">
      <TableHeader>
        <TableRow>
          {headers.map((h) => (
            <TableHead scope="col" key={h}>
              {h}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow
            key={row.id}
            className={row.disabled ? "" : "cursor-pointer"}
            onClick={(e) => {
              if (row.disabled) return;
              const button = e.currentTarget.querySelector("button");
              button?.focus();
              row.edit();
            }}
          >
            <TableCell>
              <Button
                variant="ghost"
                className="record"
                disabled={row.disabled}
              >
                {row.name}
              </Button>
            </TableCell>
            {row.details.map((item, i) => (
              <TableCell key={headers[i + 1]}>{item}</TableCell>
            ))}
            <TableCell>
              <Badge variant="secondary">{row.status}</Badge>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
