import { useCallback, useMemo, useRef } from 'react';
import { AllCommunityModule, ModuleRegistry, themeQuartz } from 'ag-grid-community';
import { AgGridReact } from 'ag-grid-react';
import { Download, Search } from 'lucide-react';

ModuleRegistry.registerModules([AllCommunityModule]);

const customQuartzTheme = themeQuartz.withParams({
  accentColor: '#1d4ed8',
  backgroundColor: '#ffffff',
  borderColor: '#e2e8f0',
  headerBackgroundColor: '#f8fafc',
  headerTextColor: '#334155',
  headerFontWeight: 600,
  headerFontSize: 12.5,
  fontSize: 13,
  fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  rowHoverColor: '#f1f5f9',
  oddRowBackgroundColor: '#ffffff',
  borderRadius: 8,
  wrapperBorderRadius: 0,
  rowHeight: 46,
  headerHeight: 42,
});

/**
 * Reusable AG Grid table wrapper shared across all Admin & future Student views.
 */
export function DataTable({
  rowData = [],
  columnDefs = [],
  defaultColDef,
  loading = false,
  quickFilterText,
  onQuickFilterChange,
  searchPlaceholder = 'Search table...',
  showSearch = false,
  showExportCsv = false,
  exportFileName = 'export.csv',
  pagination = true,
  paginationPageSize = 25,
  paginationPageSizeSelector = [10, 25, 50, 100],
  height = 500,
  getRowClass,
  onRowClicked,
  rowSelection,
  onSelectionChanged,
  toolbarLeft,
  toolbarRight,
  emptyMessage = 'No records found',
  emptySubtext = 'Try adjusting your search or filters.',
  onGridReady,
}) {
  const gridApiRef = useRef(null);

  const mergedDefaultColDef = useMemo(
    () => ({
      sortable: true,
      filter: true,
      resizable: true,
      minWidth: 110,
      flex: 1,
      ...defaultColDef,
    }),
    [defaultColDef]
  );

  const handleGridReady = useCallback(
    (params) => {
      gridApiRef.current = params.api;
      onGridReady?.(params);
    },
    [onGridReady]
  );

  const handleExportCsv = useCallback(() => {
    gridApiRef.current?.exportDataAsCsv({ fileName: exportFileName });
  }, [exportFileName]);

  const noRowsOverlayTemplate = useMemo(
    () =>
      `<div style="padding: 28px; text-align: center;">
        <div style="font-size: 14px; font-weight: 600; color: #334155;">${emptyMessage}</div>
        <div style="font-size: 12.5px; color: #64748b; margin-top: 4px;">${emptySubtext}</div>
      </div>`,
    [emptyMessage, emptySubtext]
  );

  const hasToolbar = showSearch || showExportCsv || toolbarLeft || toolbarRight;

  return (
    <div className="datatable-card">
      {hasToolbar && (
        <div className="datatable-toolbar">
          <div className="datatable-toolbar-left">
            {showSearch && (
              <div className="search-input-wrap">
                <Search size={15} />
                <input
                  type="text"
                  className="search-input"
                  value={quickFilterText ?? ''}
                  onChange={(e) => onQuickFilterChange?.(e.target.value)}
                  placeholder={searchPlaceholder}
                />
              </div>
            )}
            {toolbarLeft}
          </div>

          <div className="datatable-toolbar-right">
            {toolbarRight}
            {showExportCsv && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleExportCsv}
                disabled={rowData.length === 0}
              >
                <Download size={14} />
                Export CSV
              </button>
            )}
          </div>
        </div>
      )}

      <div className="ag-grid-container" style={{ height }}>
        <AgGridReact
          theme={customQuartzTheme}
          rowData={rowData}
          columnDefs={columnDefs}
          defaultColDef={mergedDefaultColDef}
          loading={loading}
          quickFilterText={quickFilterText}
          pagination={pagination}
          paginationPageSize={paginationPageSize}
          paginationPageSizeSelector={paginationPageSizeSelector}
          animateRows
          getRowClass={getRowClass}
          onRowClicked={onRowClicked}
          rowSelection={rowSelection}
          onSelectionChanged={onSelectionChanged}
          overlayNoRowsTemplate={noRowsOverlayTemplate}
          onGridReady={handleGridReady}
          tooltipShowDelay={250}
          suppressCellFocus
        />
      </div>
    </div>
  );
}
