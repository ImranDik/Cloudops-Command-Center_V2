import React from "react";

type Column<T> = {
  header: string;
  accessor: keyof T;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
};

type DataTableProps<T> = {
  columns: Column<T>[];
  data: T[];
};

export default function DataTable<T extends { id: number }>({
  columns,
  data,
}: DataTableProps<T>) {
  return (
    <table
      style={{
        width: "100%",
        borderCollapse: "collapse",
        marginTop: "20px",
      }}
    >
      <thead>
        <tr>
          {columns.map((column) => (
            <th
              key={String(column.accessor)}
              style={{
                borderBottom: "2px solid #ddd",
                padding: "12px",
                textAlign: "left",
                backgroundColor: "#f5f5f5",
              }}
            >
              {column.header}
            </th>
          ))}
        </tr>
      </thead>

      <tbody>
        {data.length === 0 ? (
          <tr>
            <td
              colSpan={columns.length}
              style={{
                padding: "20px",
                textAlign: "center",
              }}
            >
              No data found.
            </td>
          </tr>
        ) : (
          data.map((row) => (
            <tr key={row.id}>
              {columns.map((column) => (
                <td
                  key={String(column.accessor)}
                  style={{
                    padding: "12px",
                    borderBottom: "1px solid #eee",
                  }}
                >
                  {column.render
                    ? column.render(row[column.accessor], row)
                    : String(row[column.accessor])}
                </td>
              ))}
            </tr>
          ))
        )}
      </tbody>
    </table>
  );
}