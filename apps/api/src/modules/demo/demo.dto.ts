import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsNumber,
  IsString,
  Length,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export class PointDto {
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(-90)
  @Max(90)
  lat!: number;

  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(-180)
  @Max(180)
  lon!: number;
}

export class CompanyCandidateDto {
  @IsString()
  @Length(1, 80)
  id!: string;

  @ValidateNested()
  @Type(() => PointDto)
  hub!: PointDto;

  @IsInt()
  @Min(1)
  @Max(100)
  capacity!: number;

  @IsInt()
  @Min(0)
  @Max(Number.MAX_SAFE_INTEGER)
  activeJobs!: number;

  @IsBoolean()
  available!: boolean;
}

export class DemoRankRequestDto {
  @ValidateNested()
  @Type(() => PointDto)
  pickup!: PointDto;

  @ValidateNested()
  @Type(() => PointDto)
  dropoff!: PointDto;

  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => CompanyCandidateDto)
  companies!: CompanyCandidateDto[];
}
