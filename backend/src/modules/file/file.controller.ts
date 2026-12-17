import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  Query,
  UploadedFile,
  UseInterceptors,
  ParseFilePipe,
  FileTypeValidator,
  MaxFileSizeValidator,
  Logger,
  StreamableFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { FileService } from './file.service';
import { extractKeyFromUrl } from 'src/common/utils/file-mime.util';
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_COVER_FILE_SIZE,
} from 'src/common/constants/file.constant';
import {
  ApiTags,
  ApiOperation,
  ApiQuery,
  ApiParam,
  ApiConsumes,
  ApiBody,
} from '@nestjs/swagger';

@ApiTags('Files')
@Controller('files')
export class FileController {
  private readonly logger = new Logger(FileController.name);

  constructor(private readonly fileService: FileService) {}

  @Post('upload/cover')
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({ summary: 'Upload a cover image' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
      },
    },
  })
  async uploadCover(
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: MAX_COVER_FILE_SIZE }),
          new FileTypeValidator({
            fileType: new RegExp(`^(${ALLOWED_IMAGE_MIME_TYPES.join('|')})$`),
          }),
        ],
      }),
    )
    file: Express.Multer.File,
  ) {
    return this.fileService.upload('manga/cover', file.buffer, file.mimetype);
  }

  @Get('download')
  @ApiOperation({ summary: 'Download a file by public storage URL' })
  @ApiQuery({ name: 'url', required: true, description: 'Public object URL' })
  async download(@Query('url') url: string): Promise<StreamableFile> {
    if (!url) {
      throw new BadRequestException('url query parameter is required');
    }

    const key = extractKeyFromUrl(
      url,
      this.fileService.publicUrl,
      this.fileService.bucket,
    );

    if (!key) {
      throw new BadRequestException('Invalid storage URL');
    }
    return await this.fileService.download(key);
  }

  @Delete('*key')
  @ApiOperation({ summary: 'Delete a file by key' })
  @ApiParam({ name: 'key', description: 'Object storage key' })
  async delete(@Param('key') key: string) {
    await this.fileService.delete(key);
  }
}
