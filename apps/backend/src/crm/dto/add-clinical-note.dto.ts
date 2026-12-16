import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class AddClinicalNoteDto {
  @IsNotEmpty()
  @IsString()
  @MaxLength(4000)
  content: string;
}
