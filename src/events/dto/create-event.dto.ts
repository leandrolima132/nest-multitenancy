import { IsDateString, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateEventDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name: string;

  @IsString()
  @MinLength(2)
  @MaxLength(2000)
  description: string;

  @IsDateString({}, { message: 'Data deve estar em formato ISO 8601' })
  date: string;
}
