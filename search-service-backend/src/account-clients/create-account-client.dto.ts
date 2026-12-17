import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, Matches, MaxLength } from 'class-validator';

export class CreateAccountClientDto {
  @ApiProperty({ description: 'Nombre y apellido del cliente', maxLength: 120 })
  @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @Matches(/\S/)
  @MaxLength(120)
  fullName: string;

  @ApiProperty({ description: 'Teléfono como texto, incluyendo código de país o área si corresponde', example: '+54 221 555-1234' })
  @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim() : value)
  @IsString()
  @Matches(/^[+()\d .-]{6,40}$/, { message: 'phone debe ser un teléfono de entre 6 y 40 caracteres.' })
  @Matches(/^(?:\D*\d){6}/, { message: 'phone debe contener al menos seis dígitos.' })
  phone: string;

  @ApiProperty({ description: 'Correo del cliente', maxLength: 254 })
  @Transform(({ value }: { value: unknown }) => typeof value === 'string' ? value.trim().toLowerCase() : value)
  @IsEmail()
  @MaxLength(254)
  email: string;
}
