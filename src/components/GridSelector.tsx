import { Grid3x3, Grid2x2, Columns2, Rows3, Crop } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export interface GridConfig {
  rows: number;
  cols: number;
  isCustom?: boolean;
  customSize?: {
    x: number;
    y: number;
    width: number;
    height: number;
    pageWidth: number;
    pageHeight: number;
  };
}

interface GridSelectorProps {
  onSelect: (config: GridConfig) => void;
  onCustomClick: () => void;
  selected: GridConfig | null;
}

const gridPresets = [
  { rows: 1, cols: 2, label: "2 Pages (1×2)", icon: Columns2 },
  { rows: 2, cols: 1, label: "2 Pages (2×1)", icon: Rows3 },
  { rows: 2, cols: 2, label: "4 Pages (2×2)", icon: Grid2x2 },
  { rows: 2, cols: 3, label: "6 Pages (2×3)", icon: Grid3x3 },
  { rows: 3, cols: 2, label: "6 Pages (3×2)", icon: Grid3x3 },
  { rows: 3, cols: 3, label: "9 Pages (3×3)", icon: Grid3x3 },
];

export const GridSelector = ({ onSelect, onCustomClick, selected }: GridSelectorProps) => {
  const isSelected = (preset: GridConfig) =>
    selected?.rows === preset.rows && selected?.cols === preset.cols;

  return (
    <Card className="p-6 space-y-4 shadow-card">
      <div className="space-y-2">
        <h3 className="text-lg font-semibold">Select Grid Layout</h3>
        <p className="text-sm text-muted-foreground">
          Choose how your pages are arranged
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {gridPresets.map((preset) => {
          const Icon = preset.icon;
          return (
            <Button
              key={`${preset.rows}-${preset.cols}`}
              variant={isSelected(preset) ? "default" : "outline"}
              className="h-auto py-4 flex flex-col gap-2"
              onClick={() => onSelect({ rows: preset.rows, cols: preset.cols })}
            >
              <Icon className="w-6 h-6" />
              <span className="text-xs font-medium">{preset.label}</span>
            </Button>
          );
        })}
        
        <Button
          variant={selected?.isCustom ? "default" : "outline"}
          className="h-auto py-4 flex flex-col gap-2"
          onClick={onCustomClick}
        >
          <Crop className="w-6 h-6" />
          <span className="text-xs font-medium">Custom Size</span>
        </Button>
      </div>
    </Card>
  );
};
